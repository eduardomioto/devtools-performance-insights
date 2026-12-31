"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Database, Zap, ImageIcon, Code, FileText, Cpu } from "lucide-react";

interface ResourceAnalysisProps {
  data: any;
}

export default function ResourceAnalysis({ data }: ResourceAnalysisProps) {
  // Categorize network requests
  const requestsByType = data.networkRequests.reduce((acc: any, req: any) => {
    acc[req.type] = acc[req.type] || [];
    acc[req.type].push(req);
    return acc;
  }, {});

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "script":
        return <Code className="h-4 w-4" />;
      case "stylesheet":
        return <FileText className="h-4 w-4" />;
      case "image":
        return <ImageIcon className="h-4 w-4" />;
      case "wasm":
        return <Cpu className="h-4 w-4" />;
      case "xhr":
      case "fetch":
        return <Database className="h-4 w-4" />;
      default:
        return <Zap className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "script":
        return "bg-signal";
      case "stylesheet":
        return "bg-neutral-300";
      case "image":
        return "bg-neutral-400";
      case "wasm":
        return "bg-neutral-500";
      case "xhr":
      case "fetch":
        return "bg-neutral-600";
      default:
        return "bg-neutral-700";
    }
  };

  const getLargestResources = () => {
    return [...data.networkRequests].sort((a, b) => b.size - a.size).slice(0, 10);
  };

  const getSlowestResources = () => {
    return [...data.networkRequests].sort((a, b) => b.duration - a.duration).slice(0, 10);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Resource Overview */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        {Object.entries(requestsByType).map(([type, requests]: [string, any]) => (
          <Card key={type} className="border-border bg-card">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2">
                {getTypeIcon(type)}
                <div>
                  <p className="text-xs font-medium capitalize text-neutral-400 sm:text-sm">{type}</p>
                  <p className="text-lg font-medium text-neutral-100 sm:text-2xl">{requests.length}</p>
                  <p className="text-xs text-neutral-500">
                    {(requests.reduce((acc: number, req: any) => acc + req.size, 0) / 1024 / 1024).toFixed(1)}
                    MB
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="wasm" className="space-y-4">
        <div className="mobile-scroll">
          <TabsList className="grid w-full min-w-max grid-cols-2 border-border bg-card lg:min-w-0 lg:grid-cols-5">
            <TabsTrigger value="wasm" className="text-xs data-[state=active]:bg-neutral-700 sm:text-sm">
              WASM
            </TabsTrigger>
            <TabsTrigger value="glb" className="text-xs data-[state=active]:bg-neutral-700 sm:text-sm">
              3D Models
            </TabsTrigger>
            <TabsTrigger value="largest" className="text-xs data-[state=active]:bg-neutral-700 sm:text-sm">
              Largest
            </TabsTrigger>
            <TabsTrigger value="slowest" className="text-xs data-[state=active]:bg-neutral-700 sm:text-sm">
              Slowest
            </TabsTrigger>
            <TabsTrigger value="breakdown" className="text-xs data-[state=active]:bg-neutral-700 sm:text-sm">
              Breakdown
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="wasm">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-neutral-100">
                <Cpu className="h-5 w-5" />
                WebAssembly Modules
              </CardTitle>
              <CardDescription className="text-neutral-400">WASM compilation and execution performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.wasmModules.map((module: any, index: number) => (
                  <div key={index} className="space-y-3 rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-neutral-100">{module.name}</h3>
                      <Badge variant="outline" className="border-orange-500 text-orange-400">
                        {(module.size / 1024 / 1024).toFixed(1)}MB
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-neutral-400">Load Time</p>
                        <p className="font-medium text-neutral-100">{module.loadTime}ms</p>
                        <Progress value={(module.loadTime / 500) * 100} className="mt-1" />
                      </div>
                      <div>
                        <p className="text-neutral-400">Compile Time</p>
                        <p className="font-medium text-neutral-100">{module.compileTime}ms</p>
                        <Progress value={(module.compileTime / 200) * 100} className="mt-1" />
                      </div>
                      <div>
                        <p className="text-neutral-400">Instantiate Time</p>
                        <p className="font-medium text-neutral-100">{module.instantiateTime}ms</p>
                        <Progress value={(module.instantiateTime / 100) * 100} className="mt-1" />
                      </div>
                    </div>

                    <div className="rounded bg-white/[0.03] p-3">
                      <p className="mb-1 text-xs text-neutral-400">Memory Usage</p>
                      <p className="text-neutral-100">{(module.memoryUsage / 1024 / 1024).toFixed(1)}MB</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="glb">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-neutral-100">
                <ImageIcon className="h-5 w-5" />
                3D Model Files (GLB)
              </CardTitle>
              <CardDescription className="text-neutral-400">
                3D model complexity and loading performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.glbFiles.map((file: any, index: number) => (
                  <div key={index} className="space-y-3 rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-neutral-100">{file.name}</h3>
                      <Badge variant="outline" className="border-border text-neutral-200">
                        {(file.size / 1024 / 1024).toFixed(1)}MB
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                      <div>
                        <p className="text-neutral-400">Load Time</p>
                        <p className="font-medium text-neutral-100">{file.loadTime}ms</p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Vertices</p>
                        <p className="font-medium text-neutral-100">{file.vertices.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Textures</p>
                        <p className="font-medium text-neutral-100">{file.textures}</p>
                      </div>
                      <div>
                        <p className="text-neutral-400">Materials</p>
                        <p className="font-medium text-neutral-100">{file.materials}</p>
                      </div>
                    </div>

                    <div className="rounded bg-white/[0.03] p-3">
                      <p className="mb-1 text-xs text-neutral-400">Complexity Score</p>
                      <div className="flex items-center space-x-2">
                        <Progress
                          value={Math.min(
                            100,
                            ((file.vertices / 1000 + file.textures * 2 + file.materials * 3) / 10) * 100
                          )}
                          className="flex-1"
                        />
                        <span className="text-sm text-neutral-100">
                          {Math.round(((file.vertices / 1000 + file.textures * 2 + file.materials * 3) / 10) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="largest">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-neutral-100">Largest Resources</CardTitle>
              <CardDescription className="text-neutral-400">Top 10 resources by file size</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {getLargestResources().map((resource, index) => (
                  <div key={index} className="flex items-center space-x-3 rounded-lg bg-white/[0.03] p-3">
                    <div className="flex min-w-0 flex-1 items-center space-x-2">
                      {getTypeIcon(resource.type)}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-neutral-100">{resource.url.split("/").pop()}</p>
                        <p className="text-xs text-neutral-400">{resource.domain}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="border-border text-neutral-300">
                      {resource.type}
                    </Badge>
                    <div className="text-right">
                      <p className="text-sm font-medium text-neutral-100">{(resource.size / 1024).toFixed(1)}KB</p>
                      <p className="text-xs text-neutral-400">{resource.duration}ms</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="slowest">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-neutral-100">Slowest Resources</CardTitle>
              <CardDescription className="text-neutral-400">Top 10 resources by load time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {getSlowestResources().map((resource, index) => (
                  <div key={index} className="flex items-center space-x-3 rounded-lg bg-white/[0.03] p-3">
                    <div className="flex min-w-0 flex-1 items-center space-x-2">
                      {getTypeIcon(resource.type)}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-neutral-100">{resource.url.split("/").pop()}</p>
                        <p className="text-xs text-neutral-400">{resource.domain}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="border-border text-neutral-300">
                      {resource.protocol}
                    </Badge>
                    <div className="text-right">
                      <p className="text-sm font-medium text-neutral-100">{resource.duration}ms</p>
                      <p className="text-xs text-neutral-400">{(resource.size / 1024).toFixed(1)}KB</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="breakdown">
          <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-neutral-100">Resource Type Breakdown</CardTitle>
                <CardDescription className="text-neutral-400">Distribution by resource type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(requestsByType).map(([type, requests]: [string, any]) => {
                    const totalSize = requests.reduce((acc: number, req: any) => acc + req.size, 0);
                    const avgDuration =
                      requests.reduce((acc: number, req: any) => acc + req.duration, 0) / requests.length;

                    return (
                      <div key={type} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {getTypeIcon(type)}
                            <span className="text-sm font-medium capitalize text-neutral-100">{type}</span>
                            <Badge variant="outline" className="border-border text-neutral-300">
                              {requests.length}
                            </Badge>
                          </div>
                          <div className="text-right text-sm">
                            <p className="text-neutral-100">{(totalSize / 1024 / 1024).toFixed(1)}MB</p>
                            <p className="text-neutral-400">{avgDuration.toFixed(0)}ms avg</p>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-neutral-700">
                          <div
                            className={`h-2 rounded-full ${getTypeColor(type)}`}
                            style={{
                              width: `${(requests.length / data.networkRequests.length) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-neutral-100">Performance Impact</CardTitle>
                <CardDescription className="text-neutral-400">Resource impact on page performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="rounded-lg border border-border bg-white/[0.02] p-3">
                    <h4 className="mb-2 font-medium text-red-400">High Impact Resources</h4>
                    <div className="space-y-1 text-sm">
                      <p className="text-neutral-300">WASM modules: {data.wasmModules.length} files</p>
                      <p className="text-neutral-300">GLB files: {data.glbFiles.length} files</p>
                      <p className="text-neutral-300">
                        Large scripts: {requestsByType.script?.filter((r: any) => r.size > 100000).length || 0} files
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-white/[0.02] p-3">
                    <h4 className="mb-2 font-medium text-yellow-400">Medium Impact Resources</h4>
                    <div className="space-y-1 text-sm">
                      <p className="text-neutral-300">Images: {requestsByType.image?.length || 0} files</p>
                      <p className="text-neutral-300">Stylesheets: {requestsByType.stylesheet?.length || 0} files</p>
                      <p className="text-neutral-300">
                        XHR/Fetch: {(requestsByType.xhr?.length || 0) + (requestsByType.fetch?.length || 0)} requests
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-white/[0.02] p-3">
                    <h4 className="mb-2 font-medium text-green-400">Low Impact Resources</h4>
                    <div className="space-y-1 text-sm">
                      <p className="text-neutral-300">Fonts: {requestsByType.font?.length || 0} files</p>
                      <p className="text-neutral-300">Other: {requestsByType.other?.length || 0} files</p>
                      <p className="text-neutral-300">Documents: {requestsByType.document?.length || 0} files</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
