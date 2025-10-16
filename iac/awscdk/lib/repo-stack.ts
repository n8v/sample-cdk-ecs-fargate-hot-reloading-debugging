import * as cdk from 'aws-cdk-lib';
import { DockerImageAsset, Platform } from 'aws-cdk-lib/aws-ecr-assets';
import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ecs_patterns from 'aws-cdk-lib/aws-ecs-patterns';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';

const path = require('path');

export class RepoStack extends cdk.Stack {
    constructor(scope: Construct, id: string, props?: cdk.StackProps) {
        super(scope, id, props);

        const vpc = new ec2.Vpc(this, 'VPC', {maxAzs: 2});
        const cluster = new ecs.Cluster(this, 'Cluster', {
            clusterName: 'Services',
            vpc: vpc
        });

        const asset = new DockerImageAsset(this, 'service1', {
            directory: path.join(__dirname, '../../../src'),
            platform: Platform.LINUX_AMD64,
        });

        const taskDefinition = new ecs.FargateTaskDefinition(this, "MyFargateTask", {
            cpu: 512,
            memoryLimitMiB: 2048,
        });

        taskDefinition.addVolume({
            name: 'local-src',
            host: {
                sourcePath: path.join(__dirname, '../../../src/app')
            }
        });

        const container = taskDefinition.addContainer("MyFargateContainer", {
            image: ecs.ContainerImage.fromDockerImageAsset(asset),
            logging: new ecs.AwsLogDriver({streamPrefix: "MyApp"}),
            memoryLimitMiB: 2048,
            cpu: 512
        });

        const containerPort = 30443;
        container.addPortMappings({
            containerPort: containerPort
        });

        // Match the container path with the Dockerfile WORKDIR
        container.addMountPoints({
            containerPath: '/app',
            sourceVolume: 'local-src',
            readOnly: false
        });

        const albfs = new ecs_patterns.ApplicationLoadBalancedFargateService(this, "MyFargateService", {
            cluster: cluster,
            desiredCount: 1,
            taskDefinition: taskDefinition,
            listenerPort: 80,
            publicLoadBalancer: true
        });

        // // Configure the target group to use HTTPS for backend communication
        // albfs.targetGroup.configureHealthCheck({
        //     protocol: elbv2.Protocol.HTTPS,
        //     port: '34430',
        //     path: '/',
        //     healthyHttpCodes: '200'
        // });

        // Update the target group protocol to HTTPS
        const cfnTargetGroup = albfs.targetGroup.node.defaultChild as elbv2.CfnTargetGroup;
        cfnTargetGroup.protocol = 'HTTPS';
        cfnTargetGroup.port = containerPort;

        new cdk.CfnOutput(this, 'serviceslb', {
            value: albfs.loadBalancer.loadBalancerDnsName,
        });
        new cdk.CfnOutput(this, 'localstackserviceslb', {
            value: `${albfs.loadBalancer.loadBalancerDnsName}:4566`,
        });
    }
}

module.exports = {RepoStack};
